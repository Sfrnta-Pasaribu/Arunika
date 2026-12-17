<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class MakeAdmin extends Command
{
    protected $signature = 'arunika:make-admin
        {email : Email akun yang dijadikan admin}
        {--name=Admin Arunika : Nama, dipakai bila akun dibuat baru}
        {--password= : Kata sandi, wajib bila akun belum ada}';

    protected $description = 'Jadikan sebuah akun sebagai admin (membuat akunnya bila belum ada)';

    public function handle(): int
    {
        $email = strtolower(trim($this->argument('email')));
        $user = User::where('email', $email)->first();

        if (! $user) {
            $password = (string) $this->option('password');
            if (strlen($password) < 8) {
                $this->error('Akun belum ada. Tambahkan --password=KATASANDI (minimal 8 karakter) untuk membuatnya.');

                return self::FAILURE;
            }
            $user = User::create(['name' => $this->option('name'), 'email' => $email, 'password' => $password]);
            $this->info("Akun $email dibuat.");
        }

        $user->is_admin = true;
        $user->save();
        $this->info("$email sekarang menjadi admin.");

        return self::SUCCESS;
    }
}
